package T360.EtudeService.dto;
import com.fasterxml.jackson.annotation.JsonProperty;

public class QuotaDTO {

    @JsonProperty("enqueteId")
    private Integer surveyId;

    @JsonProperty("variableQuota")
    private String questionShortcut;

    @JsonProperty("libelleReponse")
    private String responseText;

    @JsonProperty("objectifMinimum")
    private Integer minimumTargetCount;

    @JsonProperty("objectifMaximum")
    private Integer maximumTargetCount;

    @JsonProperty("completes")
    private Integer completedCount;

    @JsonProperty("restant")
    private Integer availableCount;

    @JsonProperty("autoriserDepassement")
    private Boolean allowOverQuota;

    // --- Constructeur ---
    public QuotaDTO(Integer surveyId, String questionShortcut, String responseText,
                    Integer minimumTargetCount, Integer maximumTargetCount,
                    Integer completedCount, Integer availableCount, Boolean allowOverQuota) {
        this.surveyId = surveyId;
        this.questionShortcut = questionShortcut;
        this.responseText = responseText;
        this.minimumTargetCount = minimumTargetCount;
        this.maximumTargetCount = maximumTargetCount;
        this.completedCount = completedCount;
        this.availableCount = availableCount;
        this.allowOverQuota = allowOverQuota;
    }

    // --- Getters & Setters ---
    public Integer getSurveyId() { return surveyId; }
    public void setSurveyId(Integer surveyId) { this.surveyId = surveyId; }

    public String getQuestionShortcut() { return questionShortcut; }
    public void setQuestionShortcut(String questionShortcut) { this.questionShortcut = questionShortcut; }

    public String getResponseText() { return responseText; }
    public void setResponseText(String responseText) { this.responseText = responseText; }

    public Integer getMinimumTargetCount() { return minimumTargetCount; }
    public void setMinimumTargetCount(Integer minimumTargetCount) { this.minimumTargetCount = minimumTargetCount; }

    public Integer getMaximumTargetCount() { return maximumTargetCount; }
    public void setMaximumTargetCount(Integer maximumTargetCount) { this.maximumTargetCount = maximumTargetCount; }

    public Integer getCompletedCount() { return completedCount; }
    public void setCompletedCount(Integer completedCount) { this.completedCount = completedCount; }

    public Integer getAvailableCount() { return availableCount; }
    public void setAvailableCount(Integer availableCount) { this.availableCount = availableCount; }

    public Boolean getAllowOverQuota() { return allowOverQuota; }
    public void setAllowOverQuota(Boolean allowOverQuota) { this.allowOverQuota = allowOverQuota; }
}
