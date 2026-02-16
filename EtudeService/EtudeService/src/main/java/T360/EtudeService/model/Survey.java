package T360.EtudeService.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "Surveys", schema = "dbo", catalog = "Cca")
public class Survey {

    @Id
    @Column(name = "SurveyID")
    private Long id;

    @Column(name = "SurveyTitle")
    private String title;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }
}
