package com.aivle.bookapp.service;

import com.aivle.bookapp.domain.Book;
import com.aivle.bookapp.domain.BookStatus;
import com.aivle.bookapp.dto.BookPageResponse;
import com.aivle.bookapp.dto.BookSummary;
import com.aivle.bookapp.exception.AccessDeniedException;
import com.aivle.bookapp.exception.BookNotFoundException;
import com.aivle.bookapp.exception.BookValidationException;
import com.aivle.bookapp.exception.GenreNotFoundException;
import com.aivle.bookapp.exception.InvalidFieldException;
import com.aivle.bookapp.exception.SessionExpiredException;
import com.aivle.bookapp.repository.BookRepository;
import com.aivle.bookapp.repository.GenreRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.support.PageableExecutionUtils;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeParseException;
import java.util.Arrays;
import java.util.List;
import java.util.Map;

// 정서윤 CRUD·필터 유지, 한서진 정렬 처리 결합.
// 최연진: 임시저장 – 상태별 필수값 검사(validateForPublish), 상태 필터(status) 추가.
@Service
@RequiredArgsConstructor
public class BookService {
    private final BookRepository bookRepository;
    private final GenreRepository genreRepository;

    // 목록 전체 권수를 10초 동안 기억 (BookCountCache 설명 참고)
    private final BookCountCache countCache = new BookCountCache(Duration.ofSeconds(10));

    @Transactional(readOnly = true)
    public Book findById(Long id) {
        return bookRepository.findById(id)
                .orElseThrow(()
                        -> new BookNotFoundException(id));
    }

    @Transactional
    public void delete(Long id, String loginId, String role) {
        Book book = findById(id);
        checkPermission(book, loginId, role, true);
        bookRepository.delete(book);
        countCache.clear();
    }

    // 정서윤: 인가(403). 수정=작성자, 삭제=작성자·ADMIN
    private void checkPermission(Book book, String loginId, String role, boolean allowAdmin) {
        if (loginId == null || loginId.isBlank()) {
            throw new SessionExpiredException();       // 필터가 먼저 막지만 안전장치로 유지
        }
        boolean isAuthor = loginId.equals(book.getAuthorId());   // DB의 작성자 vs 토큰의 ID
        boolean isAdmin = allowAdmin && "ADMIN".equals(role);    // 관리자 판단은 토큰의 role로
        if (!isAuthor && !isAdmin) {
            throw new AccessDeniedException();
        }
    }

    // 정서윤: 작성자는 Body의 AUTHOR_ID 대신 토큰의 로그인ID로 저장 (위조 방지)
    @Transactional
    public Book create(Book book, String loginId) {
        validateGenre(book.getGenre());
        book.setAuthorId(loginId);
        // [임시저장] 상태를 안 보내면 '완료'로 처리 (기존 등록 화면과 호환)
        if (book.getStatus() == null) {
            book.setStatus(BookStatus.PUBLISHED);
        }
        // [임시저장] '완료'일 때만 소개·장르 필수 검사
        validateForPublish(book);
        Book saved = bookRepository.save(book);
        countCache.clear();
        return saved;
    }

    @Transactional
    public Book update(Long id, Book book, String loginId, String role) {
        Book existing = findById(id);
        checkPermission(existing, loginId, role, false);
        if (StringUtils.hasText(book.getTitle())) {
            if (book.getTitle().length() > 100) {
                throw new InvalidFieldException("TITLE", "제목은 100자 이하로 입력해 주세요.");
            } else {
                existing.setTitle(book.getTitle());
            }
        }
        if (StringUtils.hasText(book.getAuthorNm())) { existing.setAuthorNm(book.getAuthorNm()); }
        if (StringUtils.hasText(book.getContent())) {
            if (book.getContent().length() > 1000) {
                throw new InvalidFieldException("CONTENT", "책 소개는 1000자 이하로 입력해 주세요.");
            } else {
                existing.setContent(book.getContent());
            }
        }

        if (book.getGenre() != null) { validateGenre(book.getGenre()); existing.setGenre(book.getGenre()); }
        if (book.getCoverImageUrl() != null) { existing.setCoverImageUrl(book.getCoverImageUrl()); }
        // [임시저장] 상태를 보냈을 때만 변경 (작성중 → 완료, 완료 → 작성중)
        if (book.getStatus() != null) { existing.setStatus(book.getStatus()); }

        // [임시저장] 기존 값과 합쳐진 최종 상태로 검사
        // (예: 소개는 예전에 써 뒀고 이번엔 '완료'만 보낸 경우도 통과)
        validateForPublish(existing);
        Book saved = bookRepository.save(existing);
        countCache.clear();    // 상태(작성중/완료)가 바뀌면 조건별 권수도 바뀜
        return saved;
    }

    // [임시저장] '완료'로 저장할 때만 소개·장르 필수 검사. 작성중(DRAFT)이면 그냥 통과
    private void validateForPublish(Book book) {
        if (book.getStatus() != BookStatus.PUBLISHED) {
            return;
        }
        if (!StringUtils.hasText(book.getContent())) {
            throw new BookValidationException("책 소개는 필수입니다.");
        }
        if (book.getGenre() == null) {
            throw new BookValidationException("장르는 필수입니다.");
        }
    }

    // 목록 페이지 크기. 기본 8권(화면 한 줄 4권 × 2줄), 한 번에 최대 100권
    // size를 크게 보내 전체를 한 번에 받아 가는 요청을 막는다 (부하 테스트: 8,000건 전체 응답 5.7MB)
    public static final int DEFAULT_PAGE_SIZE = 8;
    public static final int MAX_PAGE_SIZE = 100;

    // [임시저장] status 파라미터 추가 (null이면 전체 조회)
    // 페이지 나누기(page, size), 작성중 먼저 정렬(draftFirst) 추가. 응답에서 책 소개(CONTENT)는 뺌
    // DB에서도 목록에 필요한 칼럼만 읽는다 (BookRepository.findBooks)
    @Transactional(readOnly=true)
    public BookPageResponse findBooks(String authorId, Long genre, String createdAtGte, String keyword,
                                      BookStatus status, String sort, String order,
                                      Integer page, Integer size, boolean draftFirst) {

        Sort sortSpec = buildSort(sort, order, draftFirst);
        Pageable pageable = buildPageable(page, size, sortSpec);
        LocalDateTime from = null;

        if (createdAtGte != null) {
            try {
                from = OffsetDateTime.parse(createdAtGte)
                        .atZoneSameInstant(ZoneId.systemDefault())
                        .toLocalDateTime();
            } catch (DateTimeParseException e) {
                // 날짜 형식이 틀리면 500 대신 400 (팀 공통 입력값 오류)
                throw new InvalidFieldException("CREATED_AT_gte", "날짜 형식이 올바르지 않습니다. 예: 2025-01-01T00:00:00Z");
            }
        }
        // 검색어가 공백뿐이면 검색 조건 없이 조회 (LIKE '%  %'로 엉뚱하게 걸러지지 않게)
        String kw = StringUtils.hasText(keyword) ? keyword.trim() : null;
        List<BookSummary> items = bookRepository.findBooks(authorId, genre, from, kw, status, pageable);
        // 전체 권수: 첫 페이지가 다 차지 않았거나 마지막 페이지면 COUNT 없이 계산 (PageableExecutionUtils)
        // 그 밖에는 같은 조건의 권수를 잠깐 기억해 두고 다시 세지 않음
        List<Object> countKey = Arrays.asList(authorId, genre, from, kw, status);
        LocalDateTime fromFinal = from;
        Page<BookSummary> result = PageableExecutionUtils.getPage(items, pageable,
                () -> countCache.get(countKey,
                        () -> bookRepository.countBooks(authorId, genre, fromFinal, kw, status)));
        return BookPageResponse.from(result);
    }

    // page는 0부터. 음수면 400, size는 1 미만이면 400, 최대값보다 크면 최대값으로 줄임
    private Pageable buildPageable(Integer page, Integer size, Sort sortSpec) {
        int p = (page == null) ? 0 : page;
        int s = (size == null) ? DEFAULT_PAGE_SIZE : size;
        if (p < 0) {
            throw new InvalidFieldException("page", "page는 0 이상이어야 합니다.");
        }
        if (s < 1) {
            throw new InvalidFieldException("size", "size는 1 이상이어야 합니다.");
        }
        return PageRequest.of(p, Math.min(s, MAX_PAGE_SIZE), sortSpec);
    }

    private static final Map<String, String> ALLOWED_SORT_FIELDS = Map.of(
            "CREATED_AT", "createdAt"
    );

    // draftFirst면 작성중(DRAFT)을 맨 앞에 두고 그 안에서 요청한 순서로 정렬
    // (STATUS는 글자로 저장되어 오름차순이면 "DRAFT"가 "PUBLISHED"보다 앞)
    // 예전에는 화면이 받은 목록을 직접 정렬했지만, 페이지를 나누면 페이지마다 따로 정렬되므로 서버에서 정렬한다
    private Sort buildSort(String sort, String order, boolean draftFirst) {
        Sort base = buildSort(sort, order);
        return draftFirst ? Sort.by(Sort.Direction.ASC, "status").and(base) : base;
    }

    private Sort buildSort(String sort, String order) {
        Sort.Direction direction;
        if (order == null || order.isBlank()) {
            direction = Sort.Direction.ASC;
        } else if (order.equalsIgnoreCase("asc")) {
            direction = Sort.Direction.ASC;
        } else if (order.equalsIgnoreCase("desc")) {
            direction = Sort.Direction.DESC;
        } else {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "_order는 asc 또는 desc만 가능합니다.");
        }

        if (sort == null || sort.isBlank()) {
            return Sort.by(direction, "id");                      // json-server처럼 기본은 등록(ID) 순
        }
        String field = ALLOWED_SORT_FIELDS.get(sort);
        if (field == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "_sort 값이 올바르지 않습니다.");
        }
        // 같은 시각에 등록된 도서끼리도 순서가 일정하도록 ID로 2차 정렬
        return Sort.by(direction, field).and(Sort.by(direction, "id"));
    }

    // 이승석: 장르 번호가 실제 장르 테이블에 있는지 검사
    private void validateGenre(Long genreId) {
        if (genreId != null && !genreRepository.existsById(genreId)) {
            throw new GenreNotFoundException();
        }
    }
}