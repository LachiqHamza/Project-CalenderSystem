package T360.EtudeService.controller;

import T360.EtudeService.model.Lists;
import T360.EtudeService.services.ListsService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/lists")
public class ListsController {

    private final ListsService listsService;

    public ListsController(ListsService listsService) {
        this.listsService = listsService;
    }

    @GetMapping("/survey/{surveyId}")
    public List<Long> getListIds(@PathVariable Long surveyId) {

        return listsService.getListIdsBySurveyId(surveyId);
    }
}
