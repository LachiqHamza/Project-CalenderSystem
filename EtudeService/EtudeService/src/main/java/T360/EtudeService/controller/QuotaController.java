package T360.EtudeService.controller;


import T360.EtudeService.dto.QuotaDTO;
import T360.EtudeService.services.QuotaService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/quotas")
@CrossOrigin(origins = "http://localhost:3000")
public class QuotaController {
    private final QuotaService quotaService;

    public QuotaController(QuotaService quotaService) {
        this.quotaService = quotaService;
    }

    // GET /api/quotas/survey/9
    @GetMapping("/survey/{surveyId}")
    public List<QuotaDTO> getQuotasBySurvey(@PathVariable Integer surveyId) {
        return quotaService.getQuotasBySurveyId(surveyId);
    }
}
