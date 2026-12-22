package com.aivle.bookapp.controller;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

// 헬스체크 전용 주소 테스트 (DB 없이 바로 응답하는지)
class HealthControllerTest {

    @Test
    @DisplayName("헬스체크: status=ok와 응답한 서버 이름을 돌려준다")
    void health_ok() {
        Map<String, String> res = new HealthController().health();

        assertThat(res).containsEntry("status", "ok");
        assertThat(res.get("server")).isNotBlank();
    }
}
