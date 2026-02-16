package calendar.Lists.Controller;


import calendar.Lists.DTOs.AskCallDTO;
import calendar.Lists.service.AskCallService;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/ask-call")
public class AskCallController {

    private final AskCallService service;

    public AskCallController(AskCallService service) {
        this.service = service;
    }

    @GetMapping("/telephone")
    public AskCallDTO getAskTelephone(
            @RequestParam @NotNull @Min(1) Integer listId,
            @RequestParam @NotNull @Min(1) Long callId
    ) {
        return service.getAskTelephone(listId, callId);
    }
}
