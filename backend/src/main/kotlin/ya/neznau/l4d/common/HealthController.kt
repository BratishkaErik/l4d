package ya.neznau.l4d.common

import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController
import java.time.Instant

data class HealthResponseDto(
    val status: String = "UP",
    val service: String = "l4d-backend",
    val timestamp: Instant = Instant.now(),
)

@RestController
@RequestMapping("/api/v1")
class HealthController {

    @GetMapping("/health")
    fun health(): HealthResponseDto = HealthResponseDto()
}
