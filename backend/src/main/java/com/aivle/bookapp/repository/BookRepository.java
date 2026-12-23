package com.aivle.bookapp.repository;

import com.aivle.bookapp.domain.Book;
import com.aivle.bookapp.domain.BookStatus;
import com.aivle.bookapp.dto.BookSummary;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.domain.Pageable;
import java.time.LocalDateTime;

import java.util.List;

public interface BookRepository extends JpaRepository<Book, Long> {

    List<Book> findByTitle(String title);
    List<Book> findByTitleContaining(String keyword);
    List<Book> findByTitleAndAuthorNm(String title, String authorNm);
    List<Book> findByAuthorNm(String authorNm);

    // 목록 조회 조건 (findBooks와 countBooks가 같이 씀). 값이 null이면 그 조건은 건너뜀
    String BOOK_FILTER = """
        WHERE (:authorId IS NULL OR b.authorId = :authorId)
          AND (:genre IS NULL OR b.genre = :genre)
          AND (:from IS NULL OR b.createdAt >= :from)
          AND (:status IS NULL OR b.status = :status)
          AND (:keyword IS NULL
               OR b.title LIKE CONCAT('%', :keyword, '%')
               OR b.authorNm LIKE CONCAT('%', :keyword, '%'))
        """;

    // 최연진 기본 조회 유지, 정서윤 복합 필터 추가.
    // 전체를 한 번에 돌려주지 않도록 Pageable로 페이지 나누기·정렬 적용 (부하 테스트 결과)
    // 목록 카드에 필요한 칼럼만 읽는다 (책 소개·수정일은 DB에서도 읽지 않음)
    // 전체 권수는 따로 세서 캐시하므로 여기서는 이번 페이지 도서만 돌려준다
    @Query("""
        SELECT new com.aivle.bookapp.dto.BookSummary(
            b.id, b.title, b.authorNm, b.authorId, b.genre, b.coverImageUrl, b.status, b.createdAt)
        FROM Book b
        """ + BOOK_FILTER)
    List<BookSummary> findBooks(@Param("authorId") String authorId,
                         @Param("genre") Long genre,
                         @Param("from") LocalDateTime from,
                         @Param("keyword") String keyword,
                         @Param("status") BookStatus status,
                         Pageable pageable);

    // 목록 조건에 맞는 전체 권수
    @Query("SELECT COUNT(b) FROM Book b " + BOOK_FILTER)
    long countBooks(@Param("authorId") String authorId,
                    @Param("genre") Long genre,
                    @Param("from") LocalDateTime from,
                    @Param("keyword") String keyword,
                    @Param("status") BookStatus status);
}
