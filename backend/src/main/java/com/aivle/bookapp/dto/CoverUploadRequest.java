package com.aivle.bookapp.dto;

// 표지 업로드 주소 요청: 올릴 이미지 형식 (image/png, image/jpeg, image/webp)
public record CoverUploadRequest(String contentType) {}
