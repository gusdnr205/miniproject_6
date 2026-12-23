package com.aivle.bookapp.service;

import com.aivle.bookapp.dto.CoverUploadResponse;
import jakarta.annotation.PreDestroy;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.PutObjectPresignRequest;

import java.time.Duration;
import java.util.Map;
import java.util.UUID;

// 표지 이미지 S3 업로드 주소(Presigned URL) 발급
// - 브라우저가 이미지를 S3에 직접 올리게 해서, 큰 base64 이미지가 API 요청(WAF·nginx·DB)을 거치지 않게 한다.
// - 자격 증명은 코드에 없음: EC2에서는 SDK가 EC2 역할(team6-ec2-role)의 권한을 자동으로 사용
// - 버킷 설정(COVER_BUCKET)이 없으면 503 → 프론트는 기존처럼 base64로 저장
@Service
public class CoverUploadService {

    static final String KEY_PREFIX = "covers/";
    static final Duration EXPIRES_IN = Duration.ofMinutes(5);

    // 허용하는 이미지 형식과 저장할 확장자
    private static final Map<String, String> EXTENSIONS = Map.of(
            "image/png", "png",
            "image/jpeg", "jpg",
            "image/webp", "webp"
    );

    private final String bucket;
    private final String baseUrl;
    private final String region;
    private S3Presigner presigner;   // 처음 요청할 때 만든다 (로컬처럼 버킷 설정이 없으면 만들지 않음)

    @Autowired
    public CoverUploadService(@Value("${cover.bucket:}") String bucket,
                              @Value("${cover.base-url:}") String baseUrl,
                              @Value("${cover.region:ap-northeast-2}") String region) {
        this(bucket, baseUrl, region, null);
    }

    // 테스트용: 가짜 자격 증명을 넣은 presigner를 직접 넘김
    CoverUploadService(String bucket, String baseUrl, String region, S3Presigner presigner) {
        this.bucket = bucket == null ? "" : bucket.trim();
        this.baseUrl = baseUrl == null ? "" : baseUrl.trim().replaceAll("/+$", "");   // 끝의 / 제거
        this.region = region;
        this.presigner = presigner;
    }

    public CoverUploadResponse issueUploadUrl(String contentType) {
        if (bucket.isEmpty() || baseUrl.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "표지 업로드 저장소가 설정되지 않았습니다.");
        }
        String extension = contentType == null ? null : EXTENSIONS.get(contentType);
        if (extension == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "PNG, JPEG, WEBP 이미지만 올릴 수 있습니다.");
        }

        // 파일 이름은 서버가 정함 (덮어쓰기·경로 조작 방지)
        String key = KEY_PREFIX + UUID.randomUUID() + "." + extension;

        PutObjectRequest putRequest = PutObjectRequest.builder()
                .bucket(bucket)
                .key(key)
                .contentType(contentType)   // 브라우저가 PUT할 때 같은 Content-Type이어야 서명이 맞음
                .build();
        PutObjectPresignRequest presignRequest = PutObjectPresignRequest.builder()
                .signatureDuration(EXPIRES_IN)
                .putObjectRequest(putRequest)
                .build();

        String uploadUrl = presigner().presignPutObject(presignRequest).url().toString();
        return new CoverUploadResponse(uploadUrl, baseUrl + "/" + key);
    }

    private synchronized S3Presigner presigner() {
        if (presigner == null) {
            presigner = S3Presigner.builder().region(Region.of(region)).build();
        }
        return presigner;
    }

    @PreDestroy
    void close() {
        if (presigner != null) {
            presigner.close();
        }
    }
}
