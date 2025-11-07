using api_demo.Data;
using api_demo.Dtos;
using api_demo.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authorization;

namespace api_demo.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class BooksController : ControllerBase
    {
        private readonly AppDbContext _context;

        public BooksController(AppDbContext context)
        {
            _context = context;
        }

        // GET: api/books
        [Authorize]
        [HttpGet]
        public ActionResult<IEnumerable<BookResponseDto>> GetBooks()
        {
            var books = _context.Books.ToList();

            if (books.Count == 0)
                return NotFound("No books found in the database.");

            var response = books.Select(b => new BookResponseDto
            {
                Id = b.Id,
                Title = b.Title,
                Author = b.Author,
                ISBN = b.ISBN,
                isFeatured = b.IsFeatured
            });

            return Ok(response);
        }

        // GET: api/books/{id}
        [Authorize]
        [HttpGet("{id}")]
        public ActionResult<BookResponseDto> GetBook(Guid id)
        {
            var book = _context.Books.Find(id);
            if (book == null)
                return NotFound($"Book with ID {id} not found.");

            var response = new BookResponseDto
            {
                Id = book.Id,
                Title = book.Title,
                Author = book.Author,
                ISBN = book.ISBN,
                isFeatured = book.IsFeatured
            };

            return Ok(response);
        }

        // POST: api/books
        [Authorize(Roles = "Admin")]
        [HttpPost]
        public ActionResult<BookResponseDto> PostBook(CreateBookDto bookDto)
        {
            try
            {
                // Check for duplicate ISBN
                if (_context.Books.Any(b => b.ISBN == bookDto.ISBN))
                    return BadRequest("A book with this ISBN already exists.");

                var book = new Book
                {
                    Title = bookDto.Title,
                    Author = bookDto.Author,
                    Genre = bookDto.Genre,
                    Price = bookDto.Price,
                    PublishedYear = bookDto.PublishedYear,
                    ISBN = bookDto.ISBN
                };

                _context.Books.Add(book);
                _context.SaveChanges();

                var response = new BookResponseDto
                {
                    Id = book.Id,
                    Title = book.Title,
                    Author = book.Author,
                    ISBN = book.ISBN
                };

                return Ok(response);
            }
            catch (DbUpdateException)
            {
                return StatusCode(500, "Database error occurred while saving the book.");
            }
            catch (Exception)
            {
                return StatusCode(500, "An unexpected error occurred while saving the book.");
            }
        }

        // PUT: api/books/{id}
        [Authorize(Roles = "Admin")]
        [HttpPut("{id}")]
        public IActionResult PutBook(Guid id, CreateBookDto bookDto)
        {
            var book = _context.Books.Find(id);
            if (book == null)
                return NotFound($"Book with ID {id} not found.");

            book.Title = bookDto.Title;
            book.Author = bookDto.Author;
            book.Genre = bookDto.Genre;
            book.Price = bookDto.Price;
            book.PublishedYear = bookDto.PublishedYear;
            book.ISBN = bookDto.ISBN;

            try
            {
                _context.SaveChanges();
                return Ok("Book updated successfully.");
            }
            catch (DbUpdateException ex)
            {
                if (ex.InnerException?.Message.Contains("UNIQUE") == true)
                    return BadRequest("ISBN already exists.");
                return StatusCode(500, "Database error occurred while updating the book.");
            }
            catch (Exception)
            {
                return StatusCode(500, "An unexpected error occurred while updating the book.");
            }
        }

        // DELETE: api/books/{id}
        [Authorize(Roles = "Admin")]
        [HttpDelete("{id}")]
        public IActionResult DeleteBook(Guid id)
        {
            var book = _context.Books.Find(id);
            if (book == null)
                return NotFound($"Book with ID {id} not found.");

            try
            {
                _context.Books.Remove(book);
                _context.SaveChanges();
                return Ok("Book deleted successfully.");
            }
            catch (Exception)
            {
                return StatusCode(500, "An error occurred while deleting the book.");
            }
        }

        [Authorize]
        [HttpPatch("{id}/feature")]
        public async Task<IActionResult> FeatureBook(Guid id)
        {
            // Pure permission-based check
            if (!User.HasClaim("Permission", "CanFeatureBook"))
            {
                return Forbid();
            }

            var book = await _context.Books.FindAsync(id);
            if (book == null)
                return NotFound();

            book.IsFeatured = true;
            await _context.SaveChangesAsync();
            return Ok(new { message = "Book marked as featured." });
        }
    }
}
