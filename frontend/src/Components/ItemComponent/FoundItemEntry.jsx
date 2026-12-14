import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getUserId } from '../../Services/LoginService';
import { generateId, saveFoundItem } from '../../Services/FoundItemService';
import './FoundItemEntry.css';

const emptyForm = {
  foundItemId: "",
  foundItemName: "",
  color: "",
  brand: "",
  category: "",
  location: "",
  username: "",
  foundDate: "",
  status: false
};

const FoundItemEntry = () => {
  const navigate = useNavigate();
  const [foundItem, setFoundItem] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [successMsg, setSuccessMsg] = useState("");

  const [newId, setNewId] = useState("");
  const [fdate, setFdate] = useState(new Date().toISOString().split("T")[0]);
  const [userId, setUserId] = useState("");

  const initForm = async () => {
    const idRes = await generateId();
    const userRes = await getUserId();
    setNewId(idRes.data);
    setUserId(userRes.data);
  };

  useEffect(() => {
    initForm();
  }, []);

  const onChangeHandler = (e) => {
    setSuccessMsg("");
    const { name, value } = e.target;
    setFoundItem(prev => ({ ...prev, [name]: value }));
  };

  const resetForm = async () => {
    setFoundItem(emptyForm);
    setErrors({});
    setSuccessMsg("");
    await initForm();
  };

  const foundItemSubmit = async () => {
    const submitData = {
      ...foundItem,
      foundItemId: newId,
      username: userId,
      foundDate: fdate
    };

    await saveFoundItem(submitData);
    setSuccessMsg("Found Item Submitted Successfully!");
    resetForm();
  };

  const handleValidation = (e) => {
    e.preventDefault();
    let temp = {};
    let valid = true;

    if (!foundItem.foundItemName.trim()) { temp.foundItemName = "Name required"; valid = false; }
    if (!foundItem.category.trim()) { temp.category = "Category required"; valid = false; }
    if (!foundItem.color.trim()) { temp.color = "Color required"; valid = false; }
    if (!foundItem.brand.trim()) { temp.brand = "Brand required"; valid = false; }
    if (!foundItem.location.trim()) { temp.location = "Location required"; valid = false; }

    setErrors(temp);
    if (valid) foundItemSubmit();
  };

  return (
    <div className="page-background">
      <div className="form-card">
        <h2><u>Found Item Form Submission</u></h2>

        <form onSubmit={handleValidation}>
          <label>Generated Item ID:</label>
          <input className="form-control" value={newId} readOnly />

          <label>Name:</label>
          <input name="foundItemName" className="form-control" value={foundItem.foundItemName} onChange={onChangeHandler} />
          {errors.foundItemName && <p className="error-text">{errors.foundItemName}</p>}

          <label>Category:</label>
          <input name="category" className="form-control" value={foundItem.category} onChange={onChangeHandler} />
          {errors.category && <p className="error-text">{errors.category}</p>}

          <label>Color:</label>
          <input name="color" className="form-control" value={foundItem.color} onChange={onChangeHandler} />
          {errors.color && <p className="error-text">{errors.color}</p>}

          <label>Brand:</label>
          <input name="brand" className="form-control" value={foundItem.brand} onChange={onChangeHandler} />
          {errors.brand && <p className="error-text">{errors.brand}</p>}

          <label>Location:</label>
          <input name="location" className="form-control" value={foundItem.location} onChange={onChangeHandler} />
          {errors.location && <p className="error-text">{errors.location}</p>}

          <label>Date:</label>
          <input type="date" className="form-control" value={fdate} onChange={(e) => setFdate(e.target.value)} />

          <div style={{ marginTop: 20 }}>
            <button className="btn btn-primary">Submit</button>
            &nbsp;
            <button className="btn btn-warning" type="button" onClick={resetForm}>New Form</button>
            &nbsp;
            <button className="btn btn-success" type="button" onClick={() => navigate('/StudentMenu')}>Return</button>
          </div>
        </form>

        {successMsg && <p style={{ color: "green", marginTop: 15 }}>{successMsg}</p>}
      </div>
    </div>
  );
};

export default FoundItemEntry;
