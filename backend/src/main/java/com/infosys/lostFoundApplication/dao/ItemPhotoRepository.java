package com.infosys.lostFoundApplication.dao;

import org.springframework.data.jpa.repository.JpaRepository;

import com.infosys.lostFoundApplication.bean.ItemPhoto;

public interface ItemPhotoRepository extends JpaRepository<ItemPhoto, String> {
}
