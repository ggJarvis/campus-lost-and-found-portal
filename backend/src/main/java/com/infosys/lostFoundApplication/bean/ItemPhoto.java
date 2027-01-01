package com.infosys.lostFoundApplication.bean;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;

// Kept in its own table so that item lists never load image data
@Entity
public class ItemPhoto {

    @Id
    private String itemId;

    @Column(columnDefinition = "MEDIUMBLOB", nullable = false)
    private byte[] data;

    public ItemPhoto() {
    }

    public ItemPhoto(String itemId, byte[] data) {
        this.itemId = itemId;
        this.data = data;
    }

    public byte[] getData() { return data; }
}
