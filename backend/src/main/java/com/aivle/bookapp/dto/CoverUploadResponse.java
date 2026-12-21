package com.aivle.bookapp.dto;

// 표지 업로드 주소 응답
// uploadUrl: 브라우저가 이미지를 PUT할 S3 주소 (서명 포함, 몇 분 뒤 만료)
// imageUrl:  업로드 후 화면에 보여 줄 CloudFront 주소 (도서의 COVER_IMAGE_URL로 저장)
public record CoverUploadResponse(String uploadUrl, String imageUrl) {}
