package ya.neznau.l4d.common

import io.swagger.v3.oas.models.OpenAPI
import io.swagger.v3.oas.models.info.Info
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration

@Configuration
class OpenApiConfig {

    @Bean
    fun openAPI(): OpenAPI = OpenAPI().info(
        Info()
            .title("L4D Virtual Fridge API")
            .version("v1")
            .description("REST API for fridge items, food templates, settings, and nutrition diary.")
    )
}
