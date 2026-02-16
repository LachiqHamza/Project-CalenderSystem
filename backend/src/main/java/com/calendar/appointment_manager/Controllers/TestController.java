package com.calendar.appointment_manager.Controllers;

import com.calendar.appointment_manager.services.externalsCalls.ExternalListsService;
import com.calendar.appointment_manager.services.externalsCalls.ExternalSurveyService;
import com.calendar.appointment_manager.services.externalsCalls.Survey;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/test")
public class TestController {

    private final ExternalSurveyService surveyService;
    private final ExternalListsService listsService;

    public TestController(ExternalSurveyService surveyService, ExternalListsService listsService) {
        this.surveyService = surveyService;
        this.listsService = listsService;
    }

    // Test getting a survey by ID
    @GetMapping("/survey/{id}")
    public Survey testGetSurvey(@PathVariable Long id) {
        return surveyService.getSurveyById(id);
    }

    @GetMapping("/lists/{surveyId}")
    public List<Long> testGetLists(@PathVariable Long surveyId) {
        return listsService.getListIdsBySurveyId(surveyId);
    }

}
