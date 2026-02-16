package T360.EtudeService.services;

import T360.EtudeService.model.Survey;
import T360.EtudeService.repo.SurveyRepository;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
public class SurveyService {

    private final SurveyRepository surveyRepository;

    public SurveyService(SurveyRepository surveyRepository) {
        this.surveyRepository = surveyRepository;
    }

    public Optional<Survey> getSurveyById(Long id) {
        return surveyRepository.findById(id);
    }
}
