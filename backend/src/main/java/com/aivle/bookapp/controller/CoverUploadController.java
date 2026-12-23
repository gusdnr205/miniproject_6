package com.aivle.bookapp.controller;

import com.aivle.bookapp.dto.CoverUploadRequest;
import com.aivle.bookapp.dto.CoverUploadResponse;
import com.aivle.bookapp.service.CoverUploadService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

// 표지 이미지 업로드 주소 발급 (로그인 필요: LoginFilter가 토큰 검사 후 loginId를 붙임)
// 흐름: 프론트가 이 주소를 받아 S3에 직접 PUT → 응답의 imageUrl을 도서 COVER_IMAGE_URL로 저장
@RestController
@RequiredArgsConstructor
public class CoverUploadController {

    private final CoverUploadService coverUploadService;

    @PostMapping("/covers/upload-url")
    public CoverUploadResponse issueUploadUrl(@RequestBody CoverUploadRequest request,
                                              @RequestAttribute("loginId") String loginId) {
        return coverUploadService.issueUploadUrl(request.contentType());
    }
}
