package ya.neznau.l4d.fridge

import org.springframework.data.jpa.repository.JpaRepository
import java.util.UUID

interface FridgeItemRepository : JpaRepository<FridgeItemEntity, UUID>
