package calendar.Lists.service;

import calendar.Lists.DTOs.AskCallDTO;
import calendar.Lists.repository.AskCallRepository;
import org.springframework.stereotype.Service;

@Service
public class AskCallService {

    private final AskCallRepository repository;

    public AskCallService(AskCallRepository repository) {
        this.repository = repository;
    }

    public AskCallDTO getAskTelephone(Integer listId, Long callId) {
        String tel = repository.findAskTelephone(listId, callId);

        if (tel != null && tel.startsWith("0888")) {
            tel = tel.substring(4);
        }

        return new AskCallDTO(callId, tel);
    }
}
