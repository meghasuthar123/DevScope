 package org.example.AOPDeps;

import java.io.FileInputStream;
import java.io.OutputStreamWriter;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Properties;

public class ApiGateway {
    String api_url;
    String app_id;
    HttpURLConnection conn;

    public ApiGateway(String url) {
        try {
            Properties props = new Properties();
            FileInputStream in = new FileInputStream("../config.properties");
            props.load(in);
            in.close();

            String appId = props.getProperty("appId");
            System.out.println("appId: " + appId);
            if (appId != null) {
                this.app_id = appId;
            }
        } catch (Exception e) {
            throw new RuntimeException("Could not read app id from config.properties. Please make sure it is present.");
        }
        this.api_url = url;
    }

    public void setHttpConnection(HttpURLConnection conn) {
        this.conn = conn;
    }

    public HttpURLConnection getUrlConnection(String api_endpoint) {
        try {
            URL url = new URL(api_url + api_endpoint);
            return (HttpURLConnection) url.openConnection();
        } catch (Exception e) {
            throw new RuntimeException("Could not open connection to " + api_url + api_endpoint);
        }
    }

public void send(String api_endpoint, String jsonData) {
    try {
        conn = getUrlConnection(api_endpoint);
        conn.setRequestMethod("POST");
        conn.setRequestProperty("Content-Type", "application/json");
        conn.setDoOutput(true);

        // Ensure jsonData is never null or invalid
        if (jsonData == null || jsonData.isBlank()) {
            jsonData = "[]";
        }

        String jsonWithHeader = String.format("{\"data\": %s, \"appId\": \"%s\"}", jsonData, app_id);

        System.out.println("Sending JSON to " + api_endpoint + " -> " + jsonWithHeader);

        OutputStreamWriter writer = new OutputStreamWriter(conn.getOutputStream());
        writer.write(jsonWithHeader);
        writer.flush();

        int status = conn.getResponseCode();
        if (status < 200 || status >= 300) {
            throw new RuntimeException(
                "Failed : HTTP error code : " + status + "\n" + conn.getResponseMessage() + "\n" + api_endpoint
            );
        }

    } catch (Exception e) {
        e.printStackTrace(); // print full trace instead of only message
    }
}


}
