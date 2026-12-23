package ya.neznau.l4d.settings

import org.springframework.web.bind.annotation.*

@RestController
@RequestMapping("/api/v1/settings")
class SettingsController(
    private val service: SettingsService,
) {
    @GetMapping
    fun get(): FridgeSettingsDto = service.getSettings()

    @PutMapping
    fun update(@RequestBody dto: FridgeSettingsDto): FridgeSettingsDto = service.updateSettings(dto)
}
