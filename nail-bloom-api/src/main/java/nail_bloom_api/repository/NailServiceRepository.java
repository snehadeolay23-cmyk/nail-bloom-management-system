package nail_bloom_api.repository;

import java.util.UUID;
import nail_bloom_api.model.NailService;
import org.springframework.data.jpa.repository.JpaRepository;

public interface NailServiceRepository extends JpaRepository<NailService, UUID> {
    boolean existsByNameIgnoreCase(String name);
    boolean existsByNameIgnoreCaseAndIdNot(String name, UUID id);
}
