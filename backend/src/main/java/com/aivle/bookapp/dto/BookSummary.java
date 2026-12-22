package com.aivle.bookapp.dto;

import com.aivle.bookapp.domain.Book;
import com.aivle.bookapp.domain.BookStatus;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.time.LocalDateTime;

// 목록 화면용 도서 정보: 카드에 보이는 값만 담는다.
// 책 소개(CONTENT)는 목록에 쓰지 않으므로 빼서 응답을 가볍게 한다 (소개는 상세 조회 GET /books/{id}에서)
public record BookSummary(
        @JsonProperty("ID") Long id,
        @JsonProperty("TITLE") String title,
        @JsonProperty("AUTHOR_NM") String authorNm,
        @JsonProperty("AUTHOR_ID") String authorId,
        @JsonProperty("GENRE") Long genre,
        @JsonProperty("COVER_IMAGE_URL") String coverImageUrl,
        @JsonProperty("STATUS") BookStatus status,
        @JsonProperty("CREATED_AT") LocalDateTime createdAt) {

    public static BookSummary from(Book book) {
        return new BookSummary(
                book.getId(),
                book.getTitle(),
                book.getAuthorNm(),
                book.getAuthorId(),
                book.getGenre(),
                book.getCoverImageUrl(),
                book.getStatus(),
                book.getCreatedAt());
    }
}
