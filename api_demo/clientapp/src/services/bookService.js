import axios from 'axios';

const API_URL = 'http://localhost:5054/api/books';

class BookService {
  getAuthHeader() {
    const token = localStorage.getItem('token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  async getAllBooks() {
    const response = await axios.get(API_URL, {
      headers: this.getAuthHeader()
    });
    return response.data;
  }

  async getBookById(id) {
    const response = await axios.get(`${API_URL}/${id}`, {
      headers: this.getAuthHeader()
    });
    return response.data;
  }

  async createBook(bookData) {
    const response = await axios.post(API_URL, bookData, {
      headers: this.getAuthHeader()
    });
    return response.data;
  }

  async updateBook(id, bookData) {
    const response = await axios.put(`${API_URL}/${id}`, bookData, {
      headers: this.getAuthHeader()
    });
    return response.data;
  }

  async deleteBook(id) {
    const response = await axios.delete(`${API_URL}/${id}`, {
      headers: this.getAuthHeader()
    });
    return response.data;
  }

  async featureBook(id) {
    const response = await axios.patch(`${API_URL}/${id}/feature`, {}, {
      headers: this.getAuthHeader()
    });
    return response.data;
  }
}

export default new BookService();
