package T360.Calenderservice.Services;


import T360.Calenderservice.Dto.AgentDTO;
import T360.Calenderservice.Entities.Agent;
import T360.Calenderservice.Repositories.AgentRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class AgentService {

    private final AgentRepository agentRepository;

    public AgentService(AgentRepository agentRepository) {
        this.agentRepository = agentRepository;
    }

    public List<AgentDTO> getAllAgents() {
        return agentRepository.findAll()
                .stream()
                .map(AgentDTO::fromEntity)
                .collect(Collectors.toList());
    }

    public AgentDTO getAgentById(Long id) {
        return agentRepository.findById(id)
                .map(AgentDTO::fromEntity)
                .orElse(null);
    }
    public AgentDTO getAgentByUsername(String username) {
        return agentRepository.findByUsername(username)
                .map(AgentDTO::fromEntity)
                .orElse(null);
    }

}
