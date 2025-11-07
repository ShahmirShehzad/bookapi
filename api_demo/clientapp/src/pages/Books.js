import React, { useState, useEffect } from 'react';
import bookService from '../services/bookService';
import './Books.css';

const Books = () => {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formErrors, setFormErrors] = useState({});
  const [showForm, setShowForm] = useState(false);
  const [editingBook, setEditingBook] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    author: '',
    genre: '',
    price: '',
    publishedYear: '',
    isbn: ''
  });

  useEffect(() => {
    fetchBooks();
  }, []);

  const parseErrorMessage = (error) => {
    if (typeof error.response?.data === 'string') {
      return error.response.data;
    }
    if (error.response?.data?.message) {
      return error.response.data.message;
    }
    if (error.response?.data?.errors) {
      // Handle validation errors from ASP.NET
      const errors = error.response.data.errors;
      return Object.keys(errors).map(key => errors[key].join(', ')).join('; ');
    }
    if (error.message) {
      return error.message;
    }
    return 'An unexpected error occurred';
  };

  const parseFieldErrors = (error) => {
    const fieldErrors = {};

    // Handle ASP.NET ModelState validation errors
    if (error.response?.data?.errors) {
      const errors = error.response.data.errors;
      Object.keys(errors).forEach(key => {
        const fieldName = key.toLowerCase();
        fieldErrors[fieldName] = errors[key].join(', ');
      });
      return fieldErrors;
    }

    // Handle specific backend messages for ISBN duplicate
    if (typeof error.response?.data === 'string') {
      const message = error.response.data.toLowerCase();
      if (message.includes('isbn')) {
        fieldErrors.isbn = error.response.data;
      }
    }

    return fieldErrors;
  };

  const fetchBooks = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await bookService.getAllBooks();
      setBooks(Array.isArray(data) ? data : []);
    } catch (err) {
      const errorMessage = parseErrorMessage(err);

      // Handle different HTTP status codes
      if (err.response?.status === 401) {
        setError('You are not authorized. Please login again.');
      } else if (err.response?.status === 403) {
        setError('You do not have permission to view books.');
      } else if (err.response?.status === 404) {
        setError('No books found in the database.');
        setBooks([]);
      } else {
        setError(errorMessage || 'Failed to fetch books');
      }
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      author: '',
      genre: '',
      price: '',
      publishedYear: '',
      isbn: ''
    });
    setEditingBook(null);
    setShowForm(false);
    setError('');
    setFormErrors({});
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

    // Clear field error when user starts typing
    if (formErrors[name]) {
      setFormErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setFormErrors({});

    try {
      const bookData = {
        title: formData.title,
        author: formData.author,
        genre: formData.genre,
        price: parseFloat(formData.price),
        publishedYear: parseInt(formData.publishedYear),
        isbn: formData.isbn
      };

      if (editingBook) {
        await bookService.updateBook(editingBook.id, bookData);
      } else {
        await bookService.createBook(bookData);
      }

      await fetchBooks();
      resetForm();
    } catch (err) {
      const errorMessage = parseErrorMessage(err);
      const fieldErrors = parseFieldErrors(err);

      // Set field-specific errors if available
      if (Object.keys(fieldErrors).length > 0) {
        setFormErrors(fieldErrors);
      }

      // Handle different status codes
      if (err.response?.status === 401) {
        setError('You are not authorized. Please login again.');
      } else if (err.response?.status === 403) {
        setError('You do not have permission to save books. Admin role required.');
      } else if (err.response?.status === 400) {
        setError(errorMessage);
      } else if (err.response?.status === 500) {
        setError('Server error: ' + errorMessage);
      } else {
        setError(errorMessage || 'Failed to save book');
      }
    }
  };

  const handleEdit = (book) => {
    setEditingBook(book);
    setFormData({
      title: book.title,
      author: book.author,
      genre: book.genre || '',
      price: book.price || '',
      publishedYear: book.publishedYear || '',
      isbn: book.isbn
    });
    setShowForm(true);
    setError('');
    setFormErrors({});
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this book?')) return;

    try {
      setError('');
      await bookService.deleteBook(id);
      await fetchBooks();
    } catch (err) {
      const errorMessage = parseErrorMessage(err);

      if (err.response?.status === 401) {
        setError('You are not authorized. Please login again.');
      } else if (err.response?.status === 403) {
        setError('You do not have permission to delete books. Admin role required.');
      } else if (err.response?.status === 404) {
        setError('Book not found.');
      } else {
        setError(errorMessage || 'Failed to delete book');
      }
    }
  };

  const handleFeature = async (id) => {
    try {
      setError('');
      await bookService.featureBook(id);
      await fetchBooks();
    } catch (err) {
      const errorMessage = parseErrorMessage(err);

      if (err.response?.status === 401) {
        setError('You are not authorized. Please login again.');
      } else if (err.response?.status === 403) {
        setError('You do not have permission to feature books.');
      } else if (err.response?.status === 404) {
        setError('Book not found.');
      } else {
        setError(errorMessage || 'Failed to feature book');
      }
    }
  };

  return (
    <div className="books-container">
      <div className="books-header">
        <h1>Books Management</h1>
        <button
          className="btn btn-primary"
          onClick={() => setShowForm(!showForm)}
        >
          {showForm ? 'Cancel' : '+ Add New Book'}
        </button>
      </div>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      {showForm && (
        <div className="book-form-card">
          <h3>{editingBook ? 'Edit Book' : 'Add New Book'}</h3>
          <form onSubmit={handleSubmit}>
            <div className="form-row">
              <div className="form-group">
                <label>Title *</label>
                <input
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleInputChange}
                  required
                  className={`form-control ${formErrors.title ? 'is-invalid' : ''}`}
                />
                {formErrors.title && (
                  <div className="field-error">{formErrors.title}</div>
                )}
              </div>
              <div className="form-group">
                <label>Author *</label>
                <input
                  type="text"
                  name="author"
                  value={formData.author}
                  onChange={handleInputChange}
                  required
                  className={`form-control ${formErrors.author ? 'is-invalid' : ''}`}
                />
                {formErrors.author && (
                  <div className="field-error">{formErrors.author}</div>
                )}
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Genre *</label>
                <input
                  type="text"
                  name="genre"
                  value={formData.genre}
                  onChange={handleInputChange}
                  required
                  className={`form-control ${formErrors.genre ? 'is-invalid' : ''}`}
                />
                {formErrors.genre && (
                  <div className="field-error">{formErrors.genre}</div>
                )}
              </div>
              <div className="form-group">
                <label>ISBN *</label>
                <input
                  type="text"
                  name="isbn"
                  value={formData.isbn}
                  onChange={handleInputChange}
                  required
                  className={`form-control ${formErrors.isbn ? 'is-invalid' : ''}`}
                />
                {formErrors.isbn && (
                  <div className="field-error">{formErrors.isbn}</div>
                )}
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Price *</label>
                <input
                  type="number"
                  step="0.01"
                  name="price"
                  value={formData.price}
                  onChange={handleInputChange}
                  required
                  className={`form-control ${formErrors.price ? 'is-invalid' : ''}`}
                />
                {formErrors.price && (
                  <div className="field-error">{formErrors.price}</div>
                )}
              </div>
              <div className="form-group">
                <label>Published Year *</label>
                <input
                  type="number"
                  name="publishedYear"
                  value={formData.publishedYear}
                  onChange={handleInputChange}
                  required
                  className={`form-control ${formErrors.publishedYear || formErrors.publishedyear ? 'is-invalid' : ''}`}
                />
                {(formErrors.publishedYear || formErrors.publishedyear) && (
                  <div className="field-error">{formErrors.publishedYear || formErrors.publishedyear}</div>
                )}
              </div>
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-success">
                {editingBook ? 'Update Book' : 'Add Book'}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={resetForm}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="loading">Loading books...</div>
      ) : (
        <div className="books-grid">
          {books.length === 0 ? (
            <div className="no-books">No books found. Add your first book!</div>
          ) : (
            books.map(book => (
              <div key={book.id} className="book-card">
                <div className="book-header">
                  <h3>{book.title}</h3>
                  {book.isFeatured && (
                    <span className="featured-badge">Featured</span>
                  )}
                </div>
                <div className="book-details">
                  <p><strong>Author:</strong> {book.author}</p>
                  <p><strong>ISBN:</strong> {book.isbn}</p>
                </div>
                <div className="book-actions">
                  <button
                    className="btn btn-sm btn-outline-primary"
                    onClick={() => handleEdit(book)}
                  >
                    Edit
                  </button>
                  <button
                    className="btn btn-sm btn-outline-danger"
                    onClick={() => handleDelete(book.id)}
                  >
                    Delete
                  </button>
                  {!book.isFeatured && (
                    <button
                      className="btn btn-sm btn-outline-warning"
                      onClick={() => handleFeature(book.id)}
                    >
                      Feature
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default Books;
