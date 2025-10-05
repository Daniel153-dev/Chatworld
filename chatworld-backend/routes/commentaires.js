const express = require('express');
const asyncHandler = require('express-async-handler');
const router = express.Router();
const pool = require('../config/database');
const { protect } = require('../middleware/auth');

// @desc    Delete a comment
// @route   DELETE /api/commentaires/:commentId
// @access  Private
router.delete('/:commentId', protect, asyncHandler(async (req, res) => {
  const { commentId } = req.params;
  const userId = req.user.id;

  try {
    // First, get the comment to check if user owns it
    const commentResult = await pool.query(
      'SELECT * FROM commentaires WHERE id = $1',
      [commentId]
    );

    if (commentResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Commentaire non trouvé'
      });
    }

    const comment = commentResult.rows[0];

    // Check if user owns the comment
    if (comment.utilisateur_id !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Non autorisé à supprimer ce commentaire'
      });
    }

    // Delete the comment
    await pool.query('DELETE FROM commentaires WHERE id = $1', [commentId]);

    // Update comment count for photo or video
    if (comment.photo_id) {
      await pool.query(
        'UPDATE photos SET comment_count = GREATEST(0, comment_count - 1) WHERE id = $1',
        [comment.photo_id]
      );
    } else if (comment.video_id) {
      await pool.query(
        'UPDATE videos SET comment_count = GREATEST(0, comment_count - 1) WHERE id = $1',
        [comment.video_id]
      );
    }

    res.json({
      success: true,
      message: 'Commentaire supprimé avec succès'
    });

  } catch (error) {
    console.error('Erreur suppression commentaire:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression du commentaire'
    });
  }
}));

module.exports = router;