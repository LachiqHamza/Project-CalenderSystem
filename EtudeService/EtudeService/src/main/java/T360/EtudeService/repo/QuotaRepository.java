package T360.EtudeService.repo;

import T360.EtudeService.model.Quota;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface QuotaRepository extends JpaRepository<Quota, Long> {

    // Filter out records where QuestionShortcut or ResponseText is null/empty
    @Query("SELECT q FROM Quota q WHERE q.surveyId = :surveyId " +
            "AND q.questionShortcut IS NOT NULL " +
            "AND q.questionShortcut != '' " +
            "AND q.responseText IS NOT NULL " +
            "AND q.responseText != '' " +
            "AND q.responseText != '{ DK /NA }' " +
            "AND q.responseText != 'NR'")
    List<Quota> findBySurveyId(@Param("surveyId") Integer surveyId);
}