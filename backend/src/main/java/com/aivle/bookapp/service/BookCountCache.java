package com.aivle.bookapp.service;

import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.LongSupplier;

// 목록의 전체 권수(COUNT 결과)를 조건별로 잠깐 기억해 두는 캐시
// 부하 테스트에서 목록 요청마다 COUNT가 테이블 전체를 세면서 DB CPU가 98%까지 올라
// 같은 조건의 권수는 짧은 시간 동안 다시 세지 않는다.
// 서버마다 따로 기억하므로, 다른 서버에서 등록·삭제한 결과는 최대 TTL만큼 늦게 반영된다.
class BookCountCache {

    // 검색어 조합이 끝없이 쌓이지 않도록 이 개수를 넘으면 비운다
    private static final int MAX_ENTRIES = 1000;

    private record Entry(long count, long expiresAt) {}

    private final long ttlNanos;
    private final Map<List<Object>, Entry> entries = new ConcurrentHashMap<>();

    BookCountCache(Duration ttl) {
        this.ttlNanos = ttl.toNanos();
    }

    // key: 조회 조건 목록 (null 포함 가능, Arrays.asList로 만든다)
    long get(List<Object> key, LongSupplier loader) {
        long now = System.nanoTime();
        Entry cached = entries.get(key);
        if (cached != null && now - cached.expiresAt() < 0) {
            return cached.count();
        }
        long count = loader.getAsLong();
        if (entries.size() >= MAX_ENTRIES) {
            entries.clear();
        }
        entries.put(key, new Entry(count, now + ttlNanos));
        return count;
    }

    // 이 서버에서 도서를 등록·수정·삭제하면 권수가 바뀌므로 모두 비운다
    void clear() {
        entries.clear();
    }
}
