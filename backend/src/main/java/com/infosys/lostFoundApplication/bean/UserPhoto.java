package com.infosys.lostFoundApplication.bean;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;

@Entity
public class UserPhoto {

    @Id
    private String username;

    @Column(columnDefinition = "MEDIUMBLOB", nullable = false)
    private byte[] data;

    public UserPhoto() {
    }

    public UserPhoto(String username, byte[] data) {
        this.username = username;
        this.data = data;
    }

    public byte[] getData() { return data; }

    // Accepts only a JPEG under 200 KB
    public static boolean isValid(byte[] data) {
        return data.length > 3 && data.length <= 200_000
                && data[0] == (byte) 0xFF && data[1] == (byte) 0xD8 && data[2] == (byte) 0xFF;
    }
}
