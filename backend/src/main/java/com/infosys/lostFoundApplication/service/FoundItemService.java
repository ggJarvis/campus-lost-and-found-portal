package com.infosys.lostFoundApplication.service;

import java.util.*;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.infosys.lostFoundApplication.bean.FoundItem;
import com.infosys.lostFoundApplication.bean.FoundItemDTO;
import com.infosys.lostFoundApplication.bean.LostItem;
import com.infosys.lostFoundApplication.dao.FoundItemDao;
import com.infosys.lostFoundApplication.dao.FoundItemRepository;

@Service
public class FoundItemService {

    @Autowired
    private FoundItemRepository repository;
//    private FoundItemDao foundItemDao;
    public String generateFoundItemId() {
        String newId = "";
        String id = repository.getLastId(); 

        if (id == null) {
            newId = "F100001"; 
        } else {
            int num = Integer.parseInt(id.substring(1)) + 1;
            newId = "F" + num;
        }

        return newId;
    }

    private static final int MAX_TEXT = 100;

    // Creates a new found item. The server chooses the ID, owner and starting status,
    // so nothing in the request can overwrite an existing item.
    // Keep this method synchronized and do not add @Transactional to it.
    public synchronized FoundItem createFoundItem(FoundItem request, String username) {
        FoundItem item = new FoundItem();
        item.setFoundItemName(requireText(request.getFoundItemName(), "Item name"));
        item.setCategory(requireText(request.getCategory(), "Category"));
        item.setColor(requireText(request.getColor(), "Color"));
        item.setBrand(requireText(request.getBrand(), "Brand"));
        item.setLocation(requireText(request.getLocation(), "Location"));
        item.setFoundDate(requireDate(request.getFoundDate()));
        item.setUsername(username);
        item.setStatus(false);
        item.setFoundItemId(nextFreeId());
        repository.save(item);
        return item;
    }

    private String nextFreeId() {
        String id = generateFoundItemId();
        while (repository.existsById(id)) {
            id = "F" + (Integer.parseInt(id.substring(1)) + 1);
        }
        return id;
    }

    private static String requireText(String value, String label) {
        String text = value == null ? "" : value.trim();
        if (text.isEmpty()) {
            throw new IllegalArgumentException(label + " is required.");
        }
        if (text.length() > MAX_TEXT) {
            throw new IllegalArgumentException(label + " is too long.");
        }
        return text;
    }

    private static String requireDate(String value) {
        try {
            return LocalDate.parse(value == null ? "" : value.trim()).toString();
        } catch (DateTimeParseException e) {
            throw new IllegalArgumentException("Date is invalid.");
        }
    }
    //keyword search using LIKE(partial match)
    private List<FoundItem> keywordSearch(String keyword){
    	 return repository.searchByKeyword(keyword);
    }
    
    //Fuzzy search using MySQl SOUNDEX (phonetic similarity)
    private List<FoundItem> soundexSearch(String keyword) {
        return repository.fuzzySearchBySoundex(keyword);
    }

    //Combined smart search (LIKE + SOUNDEX)
    private List<FoundItemDTO> smartSearch(String keyword){
        List<FoundItem> keywordResults = repository.searchByKeyword(keyword);
        List<FoundItem> soundexResults = repository.fuzzySearchBySoundex(keyword);

        // Merge both lists without duplicates (using FoundItem ID)
        Map<String, FoundItemDTO> merged = new LinkedHashMap<String, FoundItemDTO>();

        keywordResults.forEach(f -> merged.put(f.getFoundItemId(), new FoundItemDTO(f)));
        soundexResults.forEach(f -> merged.put(f.getFoundItemId(), new FoundItemDTO(f)));
        return new ArrayList<FoundItemDTO>(merged.values());
    }
    
    public List<FoundItemDTO> collectFoundItems(LostItem lostItem) {
        TreeSet<FoundItemDTO> itemSet=new TreeSet<FoundItemDTO>();
        itemSet.addAll(smartSearch(lostItem.getLostItemName()));
        itemSet.addAll(smartSearch(lostItem.getCategory()));
        itemSet.addAll(smartSearch(lostItem.getColor()));
        return new ArrayList<FoundItemDTO>(itemSet);

    }
}
