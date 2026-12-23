package ya.neznau.l4d.diary

import org.springframework.data.jpa.repository.JpaRepository
import ya.neznau.l4d.common.DiaryDayStatus
import java.time.LocalDate
import java.util.UUID

interface DiaryDayRepository : JpaRepository<DiaryDayEntity, UUID> {
    fun findByDate(date: LocalDate): DiaryDayEntity?
    fun findByStatusOrderByDateDesc(status: DiaryDayStatus): List<DiaryDayEntity>
    fun findAllByOrderByDateDesc(): List<DiaryDayEntity>
}
