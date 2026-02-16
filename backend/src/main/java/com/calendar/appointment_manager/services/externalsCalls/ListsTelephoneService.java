package com.calendar.appointment_manager.services.externalsCalls;

import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriComponentsBuilder;

@Service
public class ListsTelephoneService {

    private final RestTemplate restTemplate;

    public ListsTelephoneService() {
        this.restTemplate = new RestTemplate();
    }

    public String getTelephone(Integer listId, Integer callId) {
        String url = UriComponentsBuilder
                .fromHttpUrl("http://localhost:8071/api/askCall") // Lists microservice
                .queryParam("listId", listId)
                .queryParam("callId", callId)
                .toUriString();

        // returns only the telephone field
        return restTemplate.getForObject(url, String.class);
    }
}
