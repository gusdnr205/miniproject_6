package com.aivle.bookapp.dto;

import com.aivle.bookapp.domain.Book;
import org.springframework.data.domain.Page;

import java.util.List;

// 목록 한 페이지 응답
// items: 이번 페이지의 도서, page: 0부터 시작하는 페이지 번호, size: 페이지당 권수
// totalElements: 조건에 맞는 전체 권수, totalPages: 전체 페이지 수
public record BookPageResponse(
        List<BookSummary> items,
        int page,
        int size,
        long totalElements,
        int totalPages) {

    public static BookPageResponse from(Page<Book> page) {
        return new BookPageResponse(
                page.getContent().stream().map(BookSummary::from).toList(),
                page.getNumber(),
                page.getSize(),
                page.getTotalElements(),
                page.getTotalPages());
    }
}
