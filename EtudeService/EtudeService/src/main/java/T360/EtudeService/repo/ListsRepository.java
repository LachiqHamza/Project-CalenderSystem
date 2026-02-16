package T360.EtudeService.repo;

import T360.EtudeService.model.Lists;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ListsRepository extends JpaRepository<Lists, Long> {

    List<Lists> findBySurveyId(Long surveyId);
}
