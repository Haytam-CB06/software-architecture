FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /app
COPY pom.xml ./
RUN mvn -q -B dependency:go-offline
COPY src ./src
RUN mvn -q -B package -DskipTests

FROM eclipse-temurin:17-jre-alpine
WORKDIR /app
COPY --from=build /app/target/orders-*.jar app.jar
RUN adduser -D -H app
USER app
CMD ["java", "-XX:MaxRAMPercentage=60", "-jar", "app.jar"]
