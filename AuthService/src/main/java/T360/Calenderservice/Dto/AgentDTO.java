package T360.Calenderservice.Dto;

import T360.Calenderservice.Entities.Agent;

public class AgentDTO {
    private Long id;
    private String username;
    private String email;
    private String firstName;
    private String lastName;
    private String role;

    public AgentDTO(Long id, String username, String email, String firstName, String lastName, String role) {
        this.id = id;
        this.username = username;
        this.email = email;
        this.firstName = firstName;
        this.lastName = lastName;
        this.role = role;
    }

    // Factory method to map from entity → dto
    public static AgentDTO fromEntity(Agent agent) {
        return new AgentDTO(
                agent.getId(),
                agent.getUsername(),
                agent.getEmail(),
                agent.getFirstName(),
                agent.getLastName(),
                agent.getRole().name()
        );
    }

    // Getters
    public Long getId() { return id; }
    public String getUsername() { return username; }
    public String getEmail() { return email; }
    public String getFirstName() { return firstName; }
    public String getLastName() { return lastName; }
    public String getRole() { return role; }
}
