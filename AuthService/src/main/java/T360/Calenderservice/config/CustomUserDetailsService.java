package T360.Calenderservice.config;

import T360.Calenderservice.Entities.Agent;
import T360.Calenderservice.Repositories.AgentRepository;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
public class CustomUserDetailsService implements UserDetailsService {

    private final AgentRepository agentRepository;

    public CustomUserDetailsService(AgentRepository agentRepository) {
        this.agentRepository = agentRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        Agent agent = agentRepository.findByUsername(username)
                .orElseThrow(() -> new UsernameNotFoundException("User not found: " + username));


        String role = "ROLE_" + agent.getRole().name();


        return User.builder()
                .username(agent.getUsername())
                .password("{noop}" + agent.getPassword())
                .roles(role.replace("ROLE_", ""))
                .build();
    }
}
