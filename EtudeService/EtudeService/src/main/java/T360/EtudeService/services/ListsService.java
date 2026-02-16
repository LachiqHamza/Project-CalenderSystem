package T360.EtudeService.services;

import T360.EtudeService.model.Lists;
import T360.EtudeService.repo.ListsRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class ListsService {

    private final ListsRepository listsRepository;

    public ListsService(ListsRepository listsRepository) {
        this.listsRepository = listsRepository;
    }

    public List<Long> getListIdsBySurveyId(Long surveyId) {
        List<Lists> lists = listsRepository.findBySurveyId(surveyId);
        return lists.stream()
                .map(Lists::getId) // extract only the ID
                .collect(Collectors.toList());
    }

    public List<Lists> getListsBySurveyId(Long surveyId) {
        return listsRepository.findBySurveyId(surveyId);
    }
}
