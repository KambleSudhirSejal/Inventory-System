# Use an official Maven image to build the Spring Boot app
FROM maven:3.9-eclipse-temurin-25 AS build
WORKDIR /app

# Copy pom.xml first to cache dependencies
COPY pom.xml .
RUN mvn -B dependency:resolve-plugins dependency:go-offline

# Copy source code and build the executable JAR
COPY src ./src
RUN mvn -B clean package -DskipTests

# Runtime stage
FROM eclipse-temurin:25-jre
WORKDIR /app

# Optional: run as a non-root user
RUN useradd -r -u 1001 appuser
COPY --from=build  /app/target/demo-0.0.1-SNAPSHOT.jar .
# If your finalName isn't *-SNAPSHOT.jar, use a more specific pattern or <finalName>.jar


EXPOSE 8080

ENTRYPOINT ["java", "-jar", "/app/demo-0.0.1-SNAPSHOT.jar"]