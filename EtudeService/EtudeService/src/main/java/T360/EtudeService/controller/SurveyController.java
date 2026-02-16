package T360.EtudeService.controller;

import T360.EtudeService.model.Survey;
import T360.EtudeService.services.SurveyService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/surveys")
public class SurveyController {
    private final SurveyService surveyService;

    public SurveyController(SurveyService surveyService) {
        this.surveyService = surveyService;
    }

    @GetMapping("/{id}")
    public Survey getSurvey(@PathVariable Long id) {
        return surveyService.getSurveyById(id)
                .orElseThrow(() -> new RuntimeException("Survey not found with id " + id));
    }
}
