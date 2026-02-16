# Use official OpenJDK image
FROM openjdk:17-jdk-slim

# Set working directory
WORKDIR /app

# Copy the jar file from the target folder to the container
COPY target/Calenderservice-0.0.1-SNAPSHOT.jar app.jar

# Expose the port Spring Boot runs on
EXPOSE 8070

# Command to run the app
ENTRYPOINT ["java", "-jar", "app.jar"]
