package T360.Calenderservice.Controller;

import T360.Calenderservice.Dto.AgentDTO;
import T360.Calenderservice.Entities.Agent;
import T360.Calenderservice.Services.AgentService;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.util.List;

@CrossOrigin(origins = "http://localhost:5173", allowCredentials = "true")
@RestController
@RequestMapping("/api/agents")
public class AgentController {

    private final AgentService agentService;

    public AgentController(AgentService agentService) {
        this.agentService = agentService;
    }

    // 🔹 Get all agents
    @GetMapping
    public List<AgentDTO> getAllAgents() {
        return agentService.getAllAgents();
    }

    // 🔹 Get agent by ID
    @GetMapping("/{id}")
    public AgentDTO getAgentById(@PathVariable Long id) {
        return agentService.getAgentById(id);
    }

    // 🔹 Get agent by username
    @GetMapping("/by-username/{username}")
    public AgentDTO getByUsername(@PathVariable("username") String username) {
        String decodedUsername = java.net.URLDecoder.decode(username, StandardCharsets.UTF_8);
        return agentService.getAgentByUsername(decodedUsername);
    }


}
