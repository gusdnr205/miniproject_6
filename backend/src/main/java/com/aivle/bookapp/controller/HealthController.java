package com.aivle.bookapp.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.net.InetAddress;
import java.util.Map;

// 헬스체크 전용 주소: ALB 대상 그룹이 "살아 있니?"라고 물을 때 쓴다 (ALB 경로는 nginx를 거쳐 /api/health)
// DB를 조회하지 않아서 서버가 바빠도 빨리 응답한다. 앱이 죽으면 응답하지 못하므로 고장은 그대로 잡힌다.
// server: 응답한 서버 이름 (새로고침마다 바뀌면 ALB가 서버 여러 대에 나눠 보내는 것)
@RestController
public class HealthController {

    private final String serverName = resolveServerName();

    @GetMapping("/health")
    public Map<String, String> health() {
        return Map.of("status", "ok", "server", serverName);
    }

    // 서버 이름은 바뀌지 않으므로 시작할 때 한 번만 구한다 (요청마다 구하면 느려질 수 있음)
    private static String resolveServerName() {
        try {
            return InetAddress.getLocalHost().getHostName();
        } catch (Exception e) {
            return "unknown";
        }
    }
}
