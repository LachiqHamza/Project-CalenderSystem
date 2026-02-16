package T360.EtudeService.services;

import T360.EtudeService.dto.QuotaDTO;
import T360.EtudeService.model.Quota;
import T360.EtudeService.repo.QuotaRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class QuotaService {
    private final QuotaRepository quotaRepository;

    public QuotaService(QuotaRepository quotaRepository) {
        this.quotaRepository = quotaRepository;
    }

    public List<QuotaDTO> getQuotasBySurveyId(Integer surveyId) {
        List<Quota> quotas = quotaRepository.findBySurveyId(surveyId);

        // If no results with filtering, try without filters to debug
        if (quotas.isEmpty()) {
            quotas = quotaRepository.findAll().stream()
                    .filter(q -> q.getSurveyId() != null && q.getSurveyId().equals(surveyId))
                    .collect(Collectors.toList());
        }

        return quotas.stream()
                .map(q -> new QuotaDTO(
                        q.getSurveyId(),
                        q.getQuestionShortcut() != null ? q.getQuestionShortcut() : "Unknown",
                        q.getResponseText() != null ? q.getResponseText() : "Unknown",
                        q.getMinimumTargetCount() != null ? q.getMinimumTargetCount() : 0,
                        q.getMaximumTargetCount() != null ? q.getMaximumTargetCount() : 0,
                        q.getCompletedCount() != null ? q.getCompletedCount() : 0,
                        q.getAvailableCount() != null ? q.getAvailableCount() : 0,
                        q.getAllowOverQuota() != null ? q.getAllowOverQuota() : false
                ))
                .collect(Collectors.toList());
    }
}