package com.aivle.bookapp.service;

import com.aivle.bookapp.dto.CoverUploadResponse;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;
import org.springframework.web.server.ResponseStatusException;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

// 표지 업로드 주소 발급 단위 테스트
// 서명은 자격 증명만 있으면 네트워크 없이 만들어지므로, 가짜 키를 넣은 presigner로 실제 S3 없이 확인
@TestMethodOrder(MethodOrderer.DisplayName.class)
class CoverUploadServiceTest {

    private static final String BUCKET = "test-covers";
    private static final String BASE_URL = "https://example.cloudfront.net";

    private final S3Presigner fakePresigner = S3Presigner.builder()
            .region(Region.AP_NORTHEAST_2)
            .credentialsProvider(StaticCredentialsProvider.create(AwsBasicCredentials.create("test-key", "test-secret")))
            .build();

    private int statusOf(ResponseStatusException e) {
        return e.getStatusCode().value();
    }

    @Test
    @DisplayName("1 503: 버킷 설정이 없으면 503 (프론트는 base64로 저장)")
    void noBucket_503() {
        CoverUploadService service = new CoverUploadService("", BASE_URL, "ap-northeast-2", fakePresigner);

        assertThatThrownBy(() -> service.issueUploadUrl("image/png"))
                .isInstanceOfSatisfying(ResponseStatusException.class, e -> assertThat(statusOf(e)).isEqualTo(503));
    }

    @Test
    @DisplayName("2 503: 조회 주소(COVER_BASE_URL)가 없어도 503")
    void noBaseUrl_503() {
        CoverUploadService service = new CoverUploadService(BUCKET, "", "ap-northeast-2", fakePresigner);

        assertThatThrownBy(() -> service.issueUploadUrl("image/png"))
                .isInstanceOfSatisfying(ResponseStatusException.class, e -> assertThat(statusOf(e)).isEqualTo(503));
    }

    @Test
    @DisplayName("3 400: 이미지가 아닌 형식이나 형식 누락은 400")
    void invalidType_400() {
        CoverUploadService service = new CoverUploadService(BUCKET, BASE_URL, "ap-northeast-2", fakePresigner);

        assertThatThrownBy(() -> service.issueUploadUrl("text/html"))
                .isInstanceOfSatisfying(ResponseStatusException.class, e -> assertThat(statusOf(e)).isEqualTo(400));
        assertThatThrownBy(() -> service.issueUploadUrl(null))
                .isInstanceOfSatisfying(ResponseStatusException.class, e -> assertThat(statusOf(e)).isEqualTo(400));
    }

    @Test
    @DisplayName("4 성공: covers/UUID.png 경로로 서명된 업로드 주소와 CloudFront 조회 주소를 준다")
    void png_issuesUrls() {
        CoverUploadService service = new CoverUploadService(BUCKET, BASE_URL + "/", "ap-northeast-2", fakePresigner);

        CoverUploadResponse res = service.issueUploadUrl("image/png");

        assertThat(res.imageUrl()).startsWith(BASE_URL + "/covers/").endsWith(".png");   // 끝의 / 중복 없음
        String key = res.imageUrl().substring(BASE_URL.length() + 1);
        assertThat(res.uploadUrl())
                .startsWith("https://" + BUCKET + ".s3.ap-northeast-2.amazonaws.com/" + key)
                .contains("X-Amz-Signature=")
                .contains("X-Amz-Expires=300");                                            // 5분 만료
    }

    @Test
    @DisplayName("5 성공: JPEG는 .jpg, WEBP는 .webp로 저장하고 요청마다 다른 이름을 쓴다")
    void extensions_andUniqueKeys() {
        CoverUploadService service = new CoverUploadService(BUCKET, BASE_URL, "ap-northeast-2", fakePresigner);

        assertThat(service.issueUploadUrl("image/jpeg").imageUrl()).endsWith(".jpg");
        assertThat(service.issueUploadUrl("image/webp").imageUrl()).endsWith(".webp");
        assertThat(service.issueUploadUrl("image/png").imageUrl())
                .isNotEqualTo(service.issueUploadUrl("image/png").imageUrl());
    }
}
