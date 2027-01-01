package com.infosys.lostFoundApplication.dao;

import java.util.List;

import org.apache.commons.codec.language.Soundex;// added for fuzzy matching using SOUNDEX because it was not working with TiDB
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.infosys.lostFoundApplication.bean.FoundItem;

public interface FoundItemRepository extends JpaRepository<FoundItem, String> {
	@Query("select max(f.foundItemId) from FoundItem f")
     public String getLastId();
	
	 @Query("SELECT f FROM FoundItem f WHERE f.username = ?1")
	 public  List<FoundItem> getFoundItemsByUsername(String username);

	 //Keyword search(LIKE for partial match)
	 @Query("SELECT f FROM FoundItem f WHERE f.status=false and ( " +
		       "LOWER(f.foundItemName) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
		       "LOWER(f.color) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
		       "LOWER(f.brand) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
		       "LOWER(f.location) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
		       "LOWER(f.category) LIKE LOWER(CONCAT('%', :keyword, '%')) )")
		List<FoundItem> searchByKeyword(String keyword);
	 
	 
	 // Fuzzy matching using SOUNDEX
	//  @Query(value = "SELECT * FROM found_item WHERE status=false and (" +
	//         "SOUNDEX(found_item_name) = SOUNDEX(:keyword) OR " +
	//         "SOUNDEX(color) = SOUNDEX(:keyword) OR " +
	//         "SOUNDEX(brand) = SOUNDEX(:keyword) OR " +
	//         "SOUNDEX(location) = SOUNDEX(:keyword) OR " +
	//         "SOUNDEX(category) = SOUNDEX(:keyword))", nativeQuery = true)
	//  List<FoundItem> fuzzySearchBySoundex(String keyword);

		 List<FoundItem> findByStatusFalse();

	 // Fuzzy matching using SOUNDEX, done in Java because TiDB has no SOUNDEX()
	 default List<FoundItem> fuzzySearchBySoundex(String keyword) {
	     String target = soundexOf(keyword);
	     if (target == null) {
	         return List.of();
	     }
	     return findByStatusFalse().stream()
	             .filter(f -> target.equals(soundexOf(f.getFoundItemName()))
	                     || target.equals(soundexOf(f.getColor()))
	                     || target.equals(soundexOf(f.getBrand()))
	                     || target.equals(soundexOf(f.getLocation()))
	                     || target.equals(soundexOf(f.getCategory())))
	             .toList();
	 }

	 private static String soundexOf(String text) {
	     if (text == null || text.isBlank()) {
	         return null;
	     }
	     try {
	         String code = new Soundex().soundex(text);
	         return (code == null || code.isEmpty()) ? null : code;
	     } catch (IllegalArgumentException e) {
	         return null; // text contains characters Soundex cannot encode
	     }
	 }


    boolean existsByUsername(String username);
}
