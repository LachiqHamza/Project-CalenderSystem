package com.calendar.appointment_manager.services.externalsCalls;

import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

@Service
public class ExternalSurveyService {

    private final RestTemplate restTemplate;

    public ExternalSurveyService(RestTemplate restTemplate) {
        this.restTemplate = restTemplate;
    }

    public Survey getSurveyById(Long id) {
        String url = "http://localhost:8072/api/surveys/" + id;
        return restTemplate.getForObject(url, Survey.class);
    }
}
