FROM eclipse-temurin:25-jdk AS builder
WORKDIR /workspace

COPY gradle gradle
COPY gradlew build.gradle.kts settings.gradle.kts ./
RUN chmod +x gradlew && ./gradlew --no-daemon dependencies || true

COPY src src
RUN ./gradlew --no-daemon bootJar -x test

FROM eclipse-temurin:25-jre
WORKDIR /app

RUN groupadd -r appuser && useradd -r -g appuser appuser
COPY --from=builder /workspace/build/libs/*.jar /app/app.jar
RUN chown -R appuser:appuser /app

USER appuser
EXPOSE 8080
ENV SPRING_PROFILES_ACTIVE=prod
ENV SERVER_FORWARD_HEADERS_STRATEGY=native
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
