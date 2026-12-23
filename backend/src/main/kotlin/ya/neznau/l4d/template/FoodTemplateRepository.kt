package ya.neznau.l4d.template

import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query
import org.springframework.data.repository.query.Param
import java.util.UUID

interface FoodTemplateRepository : JpaRepository<FoodTemplateEntity, UUID> {

    @Query(
        """
        SELECT t FROM FoodTemplateEntity t
        WHERE LOWER(t.name) = LOWER(:name)
          AND LOWER(COALESCE(t.brand, '')) = LOWER(COALESCE(:brand, ''))
        """
    )
    fun findMatching(@Param("name") name: String, @Param("brand") brand: String?): List<FoodTemplateEntity>

    @Query(
        """
        SELECT t FROM FoodTemplateEntity t
        WHERE (:search IS NULL OR LOWER(t.name) LIKE LOWER(CONCAT('%', :search, '%'))
               OR LOWER(COALESCE(t.brand, '')) LIKE LOWER(CONCAT('%', :search, '%')))
        ORDER BY t.usageCount DESC, t.name ASC
        """
    )
    fun search(@Param("search") search: String?): List<FoodTemplateEntity>
}
