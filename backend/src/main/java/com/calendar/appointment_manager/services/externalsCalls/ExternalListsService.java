package com.calendar.appointment_manager.services.externalsCalls;

import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.Arrays;
import java.util.List;

@Service
public class ExternalListsService {

    private final RestTemplate restTemplate;
    private final String baseUrl = "http://localhost:8072/api/lists";

    public ExternalListsService(RestTemplate restTemplate) {
        this.restTemplate = restTemplate;
    }

    public List<Long> getListIdsBySurveyId(Long surveyId) {
        String url = baseUrl + "/survey/" + surveyId;
        Long[] listIds = restTemplate.getForObject(url, Long[].class);
        return Arrays.asList(listIds);
    }
}
