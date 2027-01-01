package com.infosys.lostFoundApplication.service;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.NoSuchElementException;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.infosys.lostFoundApplication.bean.LostItem;
import com.infosys.lostFoundApplication.dao.LostItemDao;

@Service
public class LostItemService {

    @org.springframework.beans.factory.annotation.Autowired
    private com.infosys.lostFoundApplication.dao.ItemPhotoRepository photos;

	private static final int MAX_TEXT = 100;

	// Thrown when an item has already been matched and can no longer be changed
	public static class ItemLockedException extends RuntimeException {
		private static final long serialVersionUID = 1L;

		public ItemLockedException(String message) {
			super(message);
		}
	}

	@Autowired
	private LostItemDao lostItemDao;

	// Preview shown on the form. The real ID is chosen again when the item is saved.
	public String generateLostItemId() {
		String newId = "";
		String id = lostItemDao.getLastId();
		if (id == null) {
			newId = "L100001";
		} else {
			int num = Integer.parseInt(id.substring(1)) + 1;
			newId = "L" + num;
		}
		return newId;
	}

	// Creates a new lost item. The server chooses the ID, owner and starting status,
	// so nothing in the request can overwrite an existing item.
	// Keep this method synchronized and do not add @Transactional to it.
	public synchronized LostItem createLostItem(LostItem request, String username) {
		LostItem item = new LostItem();
		item.setLostItemName(requireText(request.getLostItemName(), "Item name"));
		item.setCategory(requireText(request.getCategory(), "Category"));
		item.setColor(requireText(request.getColor(), "Color"));
		item.setBrand(requireText(request.getBrand(), "Brand"));
		item.setLocation(requireText(request.getLocation(), "Location"));
		item.setLostDate(requireDate(request.getLostDate()));
		item.setUsername(username);
		item.setStatus(false);
		item.setLostItemId(nextFreeId());
		lostItemDao.saveLostItem(item);
		return item;
	}

	// Changes the details of an item. Only the owner (or an admin) may do this,
	// and only while the item has not been matched. ID, owner and status never change here.
	public LostItem updateLostItem(String id, LostItem request, String username, boolean admin) {
		LostItem item = findChangeable(id, username, admin);
		item.setLostItemName(requireText(request.getLostItemName(), "Item name"));
		item.setCategory(requireText(request.getCategory(), "Category"));
		item.setColor(requireText(request.getColor(), "Color"));
		item.setBrand(requireText(request.getBrand(), "Brand"));
		item.setLocation(requireText(request.getLocation(), "Location"));
		item.setLostDate(requireDate(request.getLostDate()));
		lostItemDao.saveLostItem(item);
		return item;
	}

	// Deletes an item under the same rules as updateLostItem.
	public void deleteLostItem(String id, String username, boolean admin) {
		findChangeable(id, username, admin);
		lostItemDao.deleteLostItemById(id);
		photos.deleteById(id);
	}

	private LostItem findChangeable(String id, String username, boolean admin) {
		if (id == null || !lostItemDao.existsById(id)) {
			throw new NoSuchElementException("Item not found.");
		}
		LostItem item = lostItemDao.getLostItemById(id);
		if (!admin && (username == null || !username.equals(item.getUsername()))) {
			throw new SecurityException("You can only change your own items.");
		}
		if (Boolean.TRUE.equals(item.getStatus())) {
			throw new ItemLockedException("This item has already been matched, so it can no longer be changed.");
		}
		return item;
	}

	private String nextFreeId() {
		String id = generateLostItemId();
		while (lostItemDao.existsById(id)) {
			id = "L" + (Integer.parseInt(id.substring(1)) + 1);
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
}