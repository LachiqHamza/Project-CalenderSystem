package T360.EtudeService.model;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;

@Entity
@Table(name = "SurveysQuota", schema = "dbo", catalog = "Cca")
public class Quota {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "QuotaToken")
    private Long quotaToken;

    @Column(name = "SurveyId")
    @JsonProperty("enqueteId")
    private Integer surveyId;

    @Column(name = "QuestionShortcut")
    @JsonProperty("variableQuota")
    private String questionShortcut;

    @Column(name = "ResponseText")
    @JsonProperty("libelleReponse")
    private String responseText;

    @Column(name = "MinimumTargetCount")
    @JsonProperty("objectifMinimum")
    private Integer minimumTargetCount;

    @Column(name = "MaximumTargetCount")
    @JsonProperty("objectifMaximum")
    private Integer maximumTargetCount;

    @Column(name = "CompletedCount")
    @JsonProperty("completes")
    private Integer completedCount;

    @Column(name = "AvailableCount")
    @JsonProperty("restant")
    private Integer availableCount;

    @Column(name = "AllowOverQuota")
    @JsonProperty("autoriserDepassement")
    private Boolean allowOverQuota;

    // Constructors
    public Quota() {}

    public Quota(Integer surveyId, String questionShortcut, String responseText,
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

    // Getters and Setters
    public Long getQuotaToken() {
        return quotaToken;
    }

    public void setQuotaToken(Long quotaToken) {
        this.quotaToken = quotaToken;
    }

    public Integer getSurveyId() {
        return surveyId;
    }

    public void setSurveyId(Integer surveyId) {
        this.surveyId = surveyId;
    }

    public String getQuestionShortcut() {
        return questionShortcut;
    }

    public void setQuestionShortcut(String questionShortcut) {
        this.questionShortcut = questionShortcut;
    }

    public String getResponseText() {
        return responseText;
    }

    public void setResponseText(String responseText) {
        this.responseText = responseText;
    }

    public Integer getMinimumTargetCount() {
        return minimumTargetCount;
    }

    public void setMinimumTargetCount(Integer minimumTargetCount) {
        this.minimumTargetCount = minimumTargetCount;
    }

    public Integer getMaximumTargetCount() {
        return maximumTargetCount;
    }

    public void setMaximumTargetCount(Integer maximumTargetCount) {
        this.maximumTargetCount = maximumTargetCount;
    }

    public Integer getCompletedCount() {
        return completedCount;
    }

    public void setCompletedCount(Integer completedCount) {
        this.completedCount = completedCount;
    }

    public Integer getAvailableCount() {
        return availableCount;
    }

    public void setAvailableCount(Integer availableCount) {
        this.availableCount = availableCount;
    }

    public Boolean getAllowOverQuota() {
        return allowOverQuota;
    }

    public void setAllowOverQuota(Boolean allowOverQuota) {
        this.allowOverQuota = allowOverQuota;
    }
}