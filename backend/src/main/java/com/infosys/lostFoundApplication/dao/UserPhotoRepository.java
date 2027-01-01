package com.infosys.lostFoundApplication.dao;

import org.springframework.data.jpa.repository.JpaRepository;

import com.infosys.lostFoundApplication.bean.UserPhoto;

public interface UserPhotoRepository extends JpaRepository<UserPhoto, String> {
}
