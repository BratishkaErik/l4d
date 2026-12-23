package ya.neznau.l4d.diary

import jakarta.validation.Valid
import org.springframework.format.annotation.DateTimeFormat
import org.springframework.http.HttpStatus
import org.springframework.web.bind.annotation.*
import ya.neznau.l4d.common.DiaryDayStatus
import java.time.LocalDate
import java.util.UUID

@RestController
@RequestMapping("/api/v1/diary/days")
class DiaryController(
    private val service: DiaryService,
) {
    @GetMapping
    fun listDays(@RequestParam(required = false) status: DiaryDayStatus?): List<DiaryDayDto> =
        service.listDays(status)

    @GetMapping("/{date}")
    fun getDay(@PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) date: LocalDate): DiaryDayDto =
        service.getDay(date)

    @PostMapping("/{date}/entries")
    fun addEntry(
        @PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) date: LocalDate,
        @Valid @RequestBody req: CreateDiaryEntryRequest,
    ): DiaryDayDto = service.addEntry(date, req)

    @DeleteMapping("/{date}/entries/{entryId}")
    fun deleteEntry(
        @PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) date: LocalDate,
        @PathVariable entryId: UUID,
    ): DiaryDayDto = service.deleteEntry(date, entryId)

    @PostMapping("/{date}/archive")
    fun archiveDay(
        @PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) date: LocalDate,
        @RequestBody(required = false) req: ArchiveDiaryDayRequest?,
    ): DiaryDayDto = service.archiveDay(date, req)

    @PostMapping("/{date}/reopen")
    fun reopenDay(
        @PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) date: LocalDate,
    ): DiaryDayDto = service.reopenDay(date)

    @DeleteMapping("/{date}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun deleteDay(
        @PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) date: LocalDate,
    ) = service.deleteDay(date)
}
